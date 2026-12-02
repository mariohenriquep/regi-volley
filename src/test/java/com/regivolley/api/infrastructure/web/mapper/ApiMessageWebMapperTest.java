package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.domain.exception.BookingNotAllowedException;
import com.regivolley.api.domain.exception.BookingOverlapException;
import com.regivolley.api.domain.exception.BookingWindowClosedException;
import com.regivolley.api.domain.exception.BusinessRuleException;
import com.regivolley.api.domain.exception.CancellationClosedException;
import com.regivolley.api.domain.exception.CapacityBelowConfirmedException;
import com.regivolley.api.domain.exception.InvalidCapacityException;
import com.regivolley.api.domain.exception.InvalidCourtCountException;
import com.regivolley.api.domain.exception.SessionAlreadyStartedException;
import com.regivolley.api.domain.exception.SessionNotScheduledException;
import com.regivolley.api.domain.exception.SessionNotStartedException;
import com.regivolley.api.domain.model.valueobject.BookingRejectionReason;
import com.regivolley.api.domain.model.valueobject.SessionId;
import com.regivolley.api.domain.model.valueobject.SessionStatus;
import com.regivolley.api.infrastructure.web.dto.ApiError;
import com.regivolley.api.infrastructure.web.dto.RefusalReason;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** The API's messages in European Portuguese when the request asks for it (issue #115). */
class ApiMessageWebMapperTest {

    private static final Instant WHEN = Instant.parse("2026-10-20T19:00:00Z");

    @Nested
    class Language {

        @ParameterizedTest
        @CsvSource({
                "pt-PT, pt",
                "pt, pt",
                "pt-BR, pt",
                "'pt-PT,pt;q=0.9,en;q=0.8', pt",
                "en, en",
                "en-GB, en",
                "'en-US,pt;q=0.5', en",
                "'fr-FR,pt;q=0.4', pt",
                "fr, en",
                "*, en",
                "'not;a=header', en"})
        void picksPortugueseOnlyWhenTheHeaderPrefersIt(String header, String expected) {
            // Arrange / Act
            String language = ApiMessageWebMapper.language(header);

            // Assert
            assertThat(language).isEqualTo(expected);
        }

        @ParameterizedTest
        @NullAndEmptySource
        void isEnglishWithoutAHeader(String header) {
            // Arrange / Act
            String language = ApiMessageWebMapper.language(header);

            // Assert
            assertThat(language).isEqualTo("en");
        }
    }

    @Nested
    class Localize {

        @Test
        void translatesOnlyTheMessageAndKeepsWhatClientsBranchOn() {
            // Arrange
            ApiError english = new ApiError(ApiError.CONFLICT, "The member already has a booking in this session", "req-1",
                    List.of("x"), RefusalReason.DUPLICATE_BOOKING);

            // Act
            ApiError portuguese = ApiMessageWebMapper.localize(english, "pt-PT");

            // Assert
            assertThat(portuguese.message()).isEqualTo("O membro já tem uma reserva nesta sessão");
            assertThat(portuguese.code()).isEqualTo(ApiError.CONFLICT);
            assertThat(portuguese.requestId()).isEqualTo("req-1");
            assertThat(portuguese.fields()).containsExactly("x");
            assertThat(portuguese.reason()).isEqualTo(RefusalReason.DUPLICATE_BOOKING);
        }

        @ParameterizedTest
        @ValueSource(strings = {"en", "fr", ""})
        void leavesTheBodyAsItIsInEnglish(String header) {
            // Arrange
            ApiError english = ApiError.unauthenticated("req-1");

            // Act
            ApiError answered = ApiMessageWebMapper.localize(english, header);

            // Assert
            assertThat(answered).isSameAs(english);
        }

        @Test
        void keepsAMessageTheTableDoesNotKnowInEnglish() {
            // Arrange
            ApiError english = new ApiError(ApiError.BUSINESS_RULE_VIOLATION, "A brand new rule", "req-1");

            // Act
            ApiError answered = ApiMessageWebMapper.localize(english, "pt");

            // Assert
            assertThat(answered.message()).isEqualTo("A brand new rule");
        }
    }

    @Nested
    class Messages {

        @ParameterizedTest
        @CsvSource(delimiter = '|', value = {
                "Authentication is required | É preciso iniciar sessão",
                "Booking for this session opens at 13/10/2026 20:00 | As reservas para esta sessão abrem a 13/10/2026 20:00",
                "The name is required | Indique o nome",
                "The association name must have at most 100 characters | O nome da associação pode ter no máximo 100 caracteres",
                "The booking window days must be between 1 and 60 | Os dias de abertura das reservas têm de estar entre 1 e 60",
                "Cannot move the booking from waitlisted to attended | Não é possível passar a reserva de em lista de espera para presente",
                "You are not allowed to list members | Não tem permissão para ver a lista de membros",
                "You are not allowed to fly | Não tem permissão para fazer isto",
                "A PACK plan has no sessionsPerWeek | Um plano de pacote não tem sessões por semana",
                "A PACK plan needs credits of at least 1 | Num plano de pacote, os créditos têm de ser pelo menos 1",
                "A MONTHLY_UNLIMITED plan has no validityDays: it lasts one month | Um plano mensal ilimitado não tem dias de validade: dura um mês",
                "Schedule slots overlap: TUESDAY 20:30 and TUESDAY 21:00 | Os horários sobrepõem-se: terça-feira 20:30 e terça-feira 21:00",
                "The short name 'vcp' is already taken | O nome curto 'vcp' já está ocupado",
                "The member already has a subscription from 01/11/2026 to 30/11/2026 that overlaps the requested period | O membro já tem uma subscrição de 01/11/2026 a 30/11/2026 que se sobrepõe ao período pedido"})
        void readsInEuropeanPortuguese(String english, String portuguese) {
            // Arrange / Act
            String translated = ApiMessageWebMapper.toPortuguese(english);

            // Assert
            assertThat(translated).isEqualTo(portuguese);
        }

        @ParameterizedTest
        @EnumSource(BookingRejectionReason.class)
        void everyEligibilityRefusalHasATranslation(BookingRejectionReason reason) {
            // Arrange
            String english = new BookingNotAllowedException(reason).getMessage();

            // Act
            String translated = ApiMessageWebMapper.toPortuguese(english);

            // Assert
            assertThat(translated).isNotEqualTo(english);
        }

        @ParameterizedTest
        @MethodSource("com.regivolley.api.infrastructure.web.mapper.ApiMessageWebMapperTest#refusalsWithValues")
        void everyRefusalThatQuotesAValueHasATranslation(BusinessRuleException refusal) {
            // Arrange
            String english = refusal.getMessage();

            // Act
            String translated = ApiMessageWebMapper.toPortuguese(english);

            // Assert
            assertThat(translated).isNotEqualTo(english);
        }

        @ParameterizedTest
        @MethodSource("com.regivolley.api.infrastructure.web.mapper.ApiMessageWebMapperTest#literalMessagesInTheSources")
        void everyFixedMessageAUserCanMeetHasATranslation(String english) {
            // Arrange / Act
            String translated = ApiMessageWebMapper.toPortuguese(english);

            // Assert
            assertThat(translated).as(english).isNotEqualTo(english);
        }

        @ParameterizedTest
        @MethodSource("com.regivolley.api.infrastructure.web.mapper.ApiMessageWebMapperTest#actionsInTheSources")
        void everyActionAMemberMayBeRefusedHasItsOwnWords(String action) {
            // Arrange
            String english = "You are not allowed to " + action;

            // Act
            String translated = ApiMessageWebMapper.toPortuguese(english);

            // Assert
            assertThat(translated).as(action).startsWith("Não tem permissão para ").doesNotEndWith("fazer isto");
        }

        @Test
        void theSourceScanFindsTheMessages() {
            // Arrange / Act
            List<String> messages = literalMessagesInTheSources().toList();

            // Assert - a scan that finds nothing would pass the test above vacuously
            assertThat(messages).hasSizeGreaterThan(50)
                    .contains("The member already has a booking in this session", "The email address is required");
            assertThat(actionsInTheSources().toList()).hasSizeGreaterThan(40).contains("list members", "add a session to this group");
        }
    }

    static Stream<BusinessRuleException> refusalsWithValues() {
        return Stream.of(
                BookingWindowClosedException.notYetOpen(WHEN),
                BookingWindowClosedException.alreadyClosed(WHEN),
                new BookingOverlapException(new SessionId(UUID.randomUUID()), WHEN),
                new CancellationClosedException(WHEN),
                new CapacityBelowConfirmedException(4, 9),
                new InvalidCapacityException(0),
                new InvalidCourtCountException(0),
                new SessionAlreadyStartedException(WHEN),
                new SessionNotStartedException(WHEN),
                new SessionNotScheduledException(SessionStatus.CANCELLED));
    }

    private static final Path MAIN = Path.of("src/main/java/com/regivolley/api");
    private static final Pattern EXTENDS = Pattern.compile("class (\\w+) extends (\\w+)");
    private static final Pattern THROWN = Pattern.compile(
            "new (\\w+Exception)\\(\\s*(?:(?:[\\w.]+|\"[^\"]*\"),\\s*)?\"((?:[^\"\\\\]|\\\\.)+)\"\\s*(?:\\)|,(?!\\s*\"))");
    private static final Pattern ACTION = Pattern.compile(
            "(?:require(?:Admin|AdminOrCoach|StaffOf)\\(|new NotAllowedException\\()[^;]*?\"([^\"]+)\"\\)");
    private static final Pattern SUPER = Pattern.compile("super\\(\\s*\"((?:[^\"\\\\]|\\\\.)+)\"\\s*\\)");

    /**
     * Every whole literal message of a rule violation in the main sources: the ones thrown with a fixed text, and the fixed text
     * of a {@code BusinessRuleException} subclass. Messages built from values are covered by the cases above.
     */
    static Stream<String> literalMessagesInTheSources() {
        Map<String, String> parents = new HashMap<>();
        Map<String, String> sources = new HashMap<>();
        try (Stream<Path> files = Files.walk(MAIN)) {
            files.filter(file -> file.toString().endsWith(".java")).forEach(file -> {
                String source = read(file);
                sources.put(file.getFileName().toString().replace(".java", ""), source);
                Matcher extending = EXTENDS.matcher(source);
                while (extending.find()) {
                    parents.put(extending.group(1), extending.group(2));
                }
            });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        Set<String> messages = new HashSet<>();
        sources.forEach((name, source) -> {
            Matcher thrown = THROWN.matcher(source);
            while (thrown.find()) {
                // A message has words; a lone word is a field name whose message is built from values (covered above).
                if (isRuleViolation(thrown.group(1), parents) && !"NotAllowedException".equals(thrown.group(1))
                        && thrown.group(2).contains(" ")) {
                    messages.add(thrown.group(2));
                }
            }
            if (isRuleViolation(name, parents)) {
                Matcher fixed = SUPER.matcher(source);
                while (fixed.find()) {
                    messages.add(fixed.group(1));
                }
            }
        });
        return messages.stream().sorted();
    }

    /** What {@code NotAllowedException} is told a member may not do, wherever the main sources name it. */
    static Stream<String> actionsInTheSources() {
        Set<String> actions = new HashSet<>();
        try (Stream<Path> files = Files.walk(MAIN)) {
            files.filter(file -> file.toString().endsWith(".java")).forEach(file -> {
                Matcher action = ACTION.matcher(read(file));
                while (action.find()) {
                    actions.add(action.group(1));
                }
            });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return actions.stream().sorted();
    }

    private static boolean isRuleViolation(String type, Map<String, String> parents) {
        for (String current = type; current != null; current = parents.get(current)) {
            if ("BusinessRuleException".equals(parents.get(current))) {
                return true;
            }
        }
        return false;
    }

    private static String read(Path file) {
        try {
            return Files.readString(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
