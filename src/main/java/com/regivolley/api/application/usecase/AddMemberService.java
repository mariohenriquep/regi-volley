package com.regivolley.api.application.usecase;

import com.regivolley.api.application.port.LanguagePreferenceStore;
import com.regivolley.api.application.command.AddMemberCommand;
import com.regivolley.api.application.port.AccountProvisioner;
import com.regivolley.api.application.port.TransactionRunner;
import com.regivolley.api.domain.exception.MemberEmailAlreadyUsedException;
import com.regivolley.api.domain.factory.MemberFactory;
import com.regivolley.api.domain.model.entity.Association;
import com.regivolley.api.domain.model.entity.Member;
import com.regivolley.api.domain.model.valueobject.ContactDetails;
import com.regivolley.api.domain.model.valueobject.EmailAddress;
import com.regivolley.api.domain.model.valueobject.MemberRole;
import com.regivolley.api.domain.model.valueobject.PhoneNumber;
import com.regivolley.api.domain.repository.AssociationRepository;
import com.regivolley.api.domain.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.EnumSet;
import java.util.Set;

/**
 * #41. An administrator adds a person directly, for an association moving its existing players over: the member is created
 * ACTIVE at the entry level (RN-20) and, if the administrator chose another level, moved there with the administrator recorded as
 * who moved them (US-07). They may also be made a coach. After the commit they get an activation link by email
 * ({@link AccountProvisioning}). The administrator never consents on their behalf: the person accepts the privacy policy when
 * they activate (see {@code ActivateAccountService}); until then they cannot sign in, so cannot book.
 *
 * <p>An address another member of the association already uses (active or not) is refused with
 * {@link MemberEmailAlreadyUsedException}; the database constraint is the backstop for two parallel adds.
 */
@Service
public class AddMemberService implements AddMemberUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(AddMemberService.class);

    private final AssociationRepository associations;
    private final MemberRepository members;
    private final AccountProvisioner provisioner;
    private final LanguagePreferenceStore languages;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public AddMemberService(AssociationRepository associations, MemberRepository members, AccountProvisioner provisioner,
                            LanguagePreferenceStore languages, TransactionRunner transactions, Clock clock) {
        this.associations = associations;
        this.members = members;
        this.provisioner = provisioner;
        this.languages = languages;
        this.unitOfWork = new UnitOfWork(transactions);
        this.clock = clock;
    }

    @Override
    public Member execute(AddMemberCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        ContactDetails contact = ContactDetails.of(command.name(), email, PhoneNumber.of(command.phone()));
        Member added = unitOfWork.retrying(() -> attempt(command, contact));
        AccountProvisioning.afterCommit(provisioner, added);
        // Audit line (threat model M5), by id only.
        LOG.info("Member added: associationId={} memberId={} coach={} addedBy={}", added.associationId(), added.id(), command.coach(),
                command.actor().memberId());
        return added;
    }

    private Member attempt(AddMemberCommand command, ContactDetails contact) {
        var associationId = command.actor().associationId();
        Member admin = Lookups.member(members, associationId, command.actor().memberId());
        Permissions.requireAdmin(admin, "add members");
        if (members.findByEmail(associationId, contact.email()).isPresent()) {
            throw new MemberEmailAlreadyUsedException();
        }
        Association association = Lookups.association(associations, associationId);
        Set<MemberRole> roles = command.coach() ? EnumSet.of(MemberRole.MEMBER, MemberRole.COACH) : EnumSet.of(MemberRole.MEMBER);
        Member member = MemberFactory.addedByAdministrator(association, contact, roles, clock);
        if (command.levelId() != null) {
            member = member.changeLevel(association, command.levelId(), admin.id(), clock);
        }
        Member stored = members.save(member);
        // Until the new member opens the app, the best guess for their activation mail is the administrator's language (issue #117).
        languages.rememberForMember(associationId, stored.id(), command.language());
        return stored;
    }
}
