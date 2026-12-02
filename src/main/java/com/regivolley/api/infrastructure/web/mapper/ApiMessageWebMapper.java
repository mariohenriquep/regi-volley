package com.regivolley.api.infrastructure.web.mapper;

import com.regivolley.api.infrastructure.web.dto.ApiError;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The language of an error body (issue #115): the API's messages are written in English (architecture.md section 12), and a request
 * whose {@code Accept-Language} prefers Portuguese gets them in European Portuguese. Only the message changes: {@code code},
 * {@code reason} and {@code fields} stay what clients branch on.
 *
 * <p>The translation is a table of the English messages, exact or as patterns with the values they quote (a Lisbon date, a count,
 * a field name). A message the table does not know is answered in English, as before, so a new rule never breaks a response; the
 * table's test lists every message a user can meet. Keeping the table here leaves the domain's messages and exceptions untouched.
 */
public final class ApiMessageWebMapper {

    private static final List<String> SUPPORTED = List.of("en", "pt");

    private static final Map<String, String> EXACT = Map.ofEntries(
            // generic bodies (ApiError, ApiExceptionHandler)
            Map.entry("Authentication is required", "É preciso iniciar sessão"),
            Map.entry("Invalid email or password", "Email ou palavra-passe incorretos"),
            Map.entry("The link is invalid or has expired", "A ligação não é válida ou já expirou"),
            Map.entry("Too many requests, try again later", "Demasiados pedidos, tente mais tarde"),
            Map.entry("The service is busy, try again shortly", "O serviço está ocupado, tente daqui a pouco"),
            Map.entry("Access is denied", "Acesso negado"),
            Map.entry("An unexpected error occurred", "Ocorreu um erro inesperado"),
            Map.entry("Invalid request", "Pedido inválido"),
            Map.entry("The requested resource was not found", "O recurso pedido não existe"),
            Map.entry("This method is not supported here", "Este método não é suportado aqui"),
            Map.entry("The requested representation is not available", "O formato pedido não está disponível"),
            Map.entry("The request body must declare its length", "O pedido tem de indicar o seu tamanho"),
            Map.entry("The request body is too large", "O pedido é demasiado grande"),
            Map.entry("The content type is not supported", "O tipo de conteúdo não é suportado"),
            Map.entry("The data was changed by someone else in the meantime. Reload and try again",
                    "Os dados foram alterados por outra pessoa entretanto. Recarregue e tente de novo"),
            // business rules
            Map.entry("Accept the privacy policy to activate your account",
                    "Aceite a política de privacidade para ativar a sua conta"),
            Map.entry("The session must start in the future", "A sessão tem de começar no futuro"),
            Map.entry("Reordering must list every level exactly once", "A nova ordem tem de incluir cada nível uma única vez"),
            Map.entry("A training group must accept at least one level", "Um grupo de treino tem de aceitar pelo menos um nível"),
            Map.entry("An association needs at least one level", "Uma associação precisa de pelo menos um nível"),
            Map.entry("A session cannot be cancelled once attendance has been marked",
                    "Uma sessão não pode ser cancelada depois de as presenças terem sido marcadas"),
            Map.entry("The member is not active", "O membro não está ativo"),
            Map.entry("The member's level is not accepted by this group", "O nível do membro não é aceite neste grupo"),
            Map.entry("The member's plan does not give access to this group's levels",
                    "O plano do membro não dá acesso aos níveis deste grupo"),
            Map.entry("The member has no subscription valid on the session date",
                    "O membro não tem nenhuma subscrição válida na data da sessão"),
            Map.entry("The member's subscription has no balance left for this session",
                    "A subscrição do membro já não tem saldo para esta sessão"),
            Map.entry("The member's subscription payment is overdue", "O pagamento da subscrição do membro está em atraso"),
            Map.entry("A reason is required to cancel a session", "É preciso indicar um motivo para cancelar uma sessão"),
            Map.entry("The current password is not correct", "A palavra-passe atual não está correta"),
            Map.entry("The new password must be different from the current one",
                    "A nova palavra-passe tem de ser diferente da atual"),
            Map.entry("The session coach does not book a seat: they are present by default and do not count towards capacity",
                    "O treinador da sessão não reserva lugar: está presente por omissão e não conta para a lotação"),
            Map.entry("The RGPD consent must be accepted to request membership",
                    "É preciso aceitar o consentimento RGPD para pedir a adesão"),
            Map.entry("The member already has a booking in this session", "O membro já tem uma reserva nesta sessão"),
            Map.entry("The email address is not valid", "O endereço de email não é válido"),
            Map.entry("The email address is required", "Indique o endereço de email"),
            Map.entry("A cancelled event cannot be changed", "Um evento cancelado não pode ser alterado"),
            Map.entry("An event that is over cannot be cancelled", "Um evento que já terminou não pode ser cancelado"),
            Map.entry("An event that is over cannot be changed", "Um evento que já terminou não pode ser alterado"),
            Map.entry("The event must start in the future", "O evento tem de começar no futuro"),
            Map.entry("Choose the district", "Escolha o distrito"),
            Map.entry("Choose a district from the list", "Escolha um distrito da lista"),
            Map.entry("An event lasts at most 24 hours", "Um evento dura no máximo 24 horas"),
            Map.entry("The event must end after it starts", "O evento tem de terminar depois de começar"),
            Map.entry("Give either a registration link or an email address, not both",
                    "Indique uma ligação de inscrição ou um endereço de email, não os dois"),
            Map.entry("Give a registration link or an email address", "Indique uma ligação de inscrição ou um endereço de email"),
            Map.entry("The registration email address is not valid", "O endereço de email de inscrição não é válido"),
            Map.entry("The registration link must be a web address starting with https://",
                    "A ligação de inscrição tem de ser um endereço web começado por https://"),
            Map.entry("The coach must be an active member of the association holding the coach role",
                    "O treinador tem de ser um membro ativo da associação com a função de treinador"),
            Map.entry("This request could not be submitted. If you already belong to this association or have a request "
                            + "waiting for an answer, please contact the association",
                    "Não foi possível enviar este pedido. Se já pertence a esta associação ou tem um pedido à espera de resposta, "
                            + "contacte a associação"),
            Map.entry("The association must keep at least one active administrator",
                    "A associação tem de manter pelo menos um administrador ativo"),
            Map.entry("The last role of a member cannot be revoked", "Não é possível retirar a última função de um membro"),
            Map.entry("Look at most a year ahead at a time", "Consulte no máximo um ano de cada vez"),
            Map.entry("The last day must not be before the first", "O último dia não pode ser anterior ao primeiro"),
            Map.entry("The window must not end before it starts", "O período não pode terminar antes de começar"),
            Map.entry("An anonymised member cannot be changed", "Um membro anonimizado não pode ser alterado"),
            Map.entry("Another member of this association already uses this email address",
                    "Outro membro desta associação já usa este endereço de email"),
            Map.entry("The member is deactivated", "O membro está desativado"),
            Map.entry("Deactivate the member before erasing their personal data",
                    "Desative o membro antes de apagar os seus dados pessoais"),
            Map.entry("The NIF is not valid", "O NIF não é válido"),
            Map.entry("The password is required", "Indique a palavra-passe"),
            Map.entry("The password must not be your email address or the name of your association",
                    "A palavra-passe não pode ser o seu email nem o nome da sua associação"),
            Map.entry("This password is too common, choose another one", "Esta palavra-passe é demasiado comum, escolha outra"),
            Map.entry("The payment amount must be greater than zero", "O valor do pagamento tem de ser maior do que zero"),
            Map.entry("The payment date cannot be in the future", "A data do pagamento não pode ser no futuro"),
            Map.entry("A reversal cannot be reversed; record a new payment instead",
                    "Um estorno não pode ser estornado; registe antes um novo pagamento"),
            Map.entry("This payment was already reversed", "Este pagamento já foi estornado"),
            Map.entry("The phone number is not valid", "O número de telefone não é válido"),
            Map.entry("The phone number is required", "Indique o número de telefone"),
            Map.entry("A plan needs a name", "Um plano precisa de um nome"),
            Map.entry("A SINGLE_SESSION plan has exactly one credit", "Um plano de sessão avulsa tem exatamente um crédito"),
            Map.entry("The new time must be in the future", "A nova hora tem de ser no futuro"),
            Map.entry("The group already has a session at that time", "O grupo já tem uma sessão a essa hora"),
            Map.entry("The short name is required", "Indique o nome curto"),
            Map.entry("No association uses that short name", "Nenhuma associação usa esse nome curto"),
            Map.entry("The training group is archived and can no longer be changed",
                    "O grupo de treino está arquivado e já não pode ser alterado"),
            Map.entry("The venue is used by an active training group and cannot be deleted",
                    "O local é usado por um grupo de treino ativo e não pode ser apagado"),
            Map.entry("A schedule needs at least one weekly slot", "Um horário precisa de pelo menos um horário semanal"),
            Map.entry("A slot's start time and duration must be whole minutes",
                    "A hora de início e a duração de um horário têm de ser minutos inteiros"));

    /** The field names that {@code FieldRules} and the plan rules quote, with their article. */
    private static final Map<String, String> FIELDS = Map.ofEntries(
            Map.entry("association name", "o nome da associação"),
            Map.entry("booking window days", "os dias de abertura das reservas"),
            Map.entry("description", "a descrição"),
            Map.entry("free cancellation hours", "as horas de cancelamento gratuito"),
            Map.entry("group name", "o nome do grupo"),
            Map.entry("level name", "o nome do nível"),
            Map.entry("locality", "a localidade"),
            Map.entry("location", "o local"),
            Map.entry("name", "o nome"),
            Map.entry("note", "a nota"),
            Map.entry("no show limit", "o limite de faltas"),
            Map.entry("policy version", "a versão da política"),
            Map.entry("rejection reason", "o motivo da rejeição"),
            Map.entry("session generation weeks", "as semanas de geração de sessões"),
            Map.entry("title", "o título"),
            Map.entry("venue address", "a morada do local"),
            Map.entry("venue name", "o nome do local"),
            Map.entry("sessionsPerWeek", "as sessões por semana"),
            Map.entry("credits", "os créditos"),
            Map.entry("validityDays", "os dias de validade"));

    private static final Map<String, String> PLAN_TYPES = Map.of(
            "MONTHLY_UNLIMITED", "mensal ilimitado",
            "MONTHLY_N_PER_WEEK", "mensal com N sessões por semana",
            "PACK", "de pacote",
            "SINGLE_SESSION", "de sessão avulsa");

    private static final Map<String, String> STATES = Map.ofEntries(
            Map.entry("waitlisted", "em lista de espera"),
            Map.entry("confirmed", "confirmada"),
            Map.entry("attended", "presente"),
            Map.entry("no-show", "falta"),
            Map.entry("pending", "pendente"),
            Map.entry("approved", "aprovado"),
            Map.entry("rejected", "rejeitado"),
            Map.entry("active", "ativo"),
            Map.entry("inactive", "inativo"),
            Map.entry("paid", "pago"),
            Map.entry("overdue", "em atraso"),
            Map.entry("scheduled", "agendada"),
            Map.entry("completed", "concluída"),
            Map.entry("cancelled", "cancelada"));

    private static final Map<String, String> SUBJECTS = Map.of(
            "booking", "a reserva",
            "join request", "o pedido de adesão",
            "member", "o membro",
            "subscription payment", "o pagamento da subscrição",
            "session", "a sessão");

    private static final Map<String, String> DAYS = Map.of(
            "MONDAY", "segunda-feira", "TUESDAY", "terça-feira", "WEDNESDAY", "quarta-feira", "THURSDAY", "quinta-feira",
            "FRIDAY", "sexta-feira", "SATURDAY", "sábado", "SUNDAY", "domingo");

    /** What {@code NotAllowedException} says a member may not do ("You are not allowed to ..."). */
    private static final Map<String, String> ACTIONS = Map.ofEntries(
            Map.entry("add a session to this group", "adicionar uma sessão a este grupo"),
            Map.entry("cancel another member's booking", "cancelar a reserva de outro membro"),
            Map.entry("add members", "adicionar membros"),
            Map.entry("approve join requests", "aprovar pedidos de adesão"),
            Map.entry("archive training groups", "arquivar grupos de treino"),
            Map.entry("assign plans", "atribuir planos"),
            Map.entry("cancel events", "cancelar eventos"),
            Map.entry("cancel this session", "cancelar esta sessão"),
            Map.entry("change a member's level", "mudar o nível de um membro"),
            Map.entry("change the association's settings", "alterar as definições da associação"),
            Map.entry("change this session's capacity", "alterar a lotação desta sessão"),
            Map.entry("create plans", "criar planos"),
            Map.entry("create training groups", "criar grupos de treino"),
            Map.entry("deactivate members", "desativar membros"),
            Map.entry("edit events", "editar eventos"),
            Map.entry("edit plans", "editar planos"),
            Map.entry("edit training groups", "editar grupos de treino"),
            Map.entry("erase members' personal data", "apagar dados pessoais de membros"),
            Map.entry("grant roles", "atribuir funções"),
            Map.entry("list events", "ver a lista de eventos"),
            Map.entry("list join requests", "ver os pedidos de adesão"),
            Map.entry("list members", "ver a lista de membros"),
            Map.entry("list plans", "ver a lista de planos"),
            Map.entry("list training groups", "ver a lista de grupos de treino"),
            Map.entry("list venues", "ver a lista de locais"),
            Map.entry("manage the levels", "gerir os níveis"),
            Map.entry("manage venues", "gerir locais"),
            Map.entry("mark attendance in this session", "marcar presenças nesta sessão"),
            Map.entry("mark subscriptions as overdue", "marcar subscrições como em atraso"),
            Map.entry("publish events", "publicar eventos"),
            Map.entry("reactivate members", "reativar membros"),
            Map.entry("record payments", "registar pagamentos"),
            Map.entry("reject join requests", "rejeitar pedidos de adesão"),
            Map.entry("reschedule this session", "mudar a hora desta sessão"),
            Map.entry("resend an activation link", "reenviar uma ligação de ativação"),
            Map.entry("reverse payments", "estornar pagamentos"),
            Map.entry("revoke roles", "retirar funções"),
            Map.entry("see a member", "ver um membro"),
            Map.entry("see a subscription's payments", "ver os pagamentos de uma subscrição"),
            Map.entry("see payment statuses", "ver o estado dos pagamentos"),
            Map.entry("see the association's settings", "ver as definições da associação"),
            Map.entry("see the coaching sessions", "ver as sessões de treino"),
            Map.entry("see the levels", "ver os níveis"),
            Map.entry("see this session", "ver esta sessão"),
            Map.entry("see who is in this session", "ver quem está nesta sessão"),
            Map.entry("write this session's note", "escrever a nota desta sessão"));

    private record Rule(Pattern pattern, Function<Matcher, String> portuguese) {
    }

    private static final List<Rule> PATTERNS = new ArrayList<>();

    static {
        rule("Booking for this session opens at (.+)", m -> "As reservas para esta sessão abrem a " + m.group(1));
        rule("Booking for this session closed at (.+)", m -> "As reservas para esta sessão fecharam a " + m.group(1));
        rule("The member already has a booking in another session at the same time \\(starting (.+)\\)",
                m -> "O membro já tem uma reserva noutra sessão à mesma hora (começa a " + m.group(1) + ")");
        rule("The booking can no longer be cancelled: the session started at (.+)",
                m -> "A reserva já não pode ser cancelada: a sessão começou a " + m.group(1));
        rule("Capacity \\((\\d+)\\) cannot be lower than the number of confirmed bookings \\((\\d+)\\)",
                m -> "A lotação (" + m.group(1) + ") não pode ser inferior ao número de reservas confirmadas (" + m.group(2) + ")");
        rule("Capacity must be greater than zero \\(requested: (-?\\d+)\\)",
                m -> "A lotação tem de ser maior do que zero (pedido: " + m.group(1) + ")");
        rule("A venue needs at least one court \\(requested: (-?\\d+)\\)",
                m -> "Um local precisa de pelo menos um campo (pedido: " + m.group(1) + ")");
        rule("The association already has a level named '(.*)'", m -> "A associação já tem um nível chamado '" + m.group(1) + "'");
        rule("The registration link must have at most (\\d+) characters",
                m -> "A ligação de inscrição pode ter no máximo " + m.group(1) + " caracteres");
        rule("The (.+) is required", m -> field(m.group(1)).map(f -> "Indique " + f).orElse(null));
        rule("The (.+) must be between (-?\\d+) and (-?\\d+)",
                m -> field(m.group(1)).map(f -> capitalise(f) + " " + have(f) + " de estar entre " + m.group(2) + " e " + m.group(3))
                        .orElse(null));
        rule("The (.+) must have at most (\\d+) characters",
                m -> field(m.group(1)).map(f -> capitalise(f) + " pode ter no máximo " + m.group(2) + " caracteres")
                        .orElse(null));
        rule("Cannot move (the booking|the join request|the member|the subscription payment|the session) from (.+) to (.+)",
                m -> "Não é possível passar " + SUBJECTS.get(m.group(1).substring(4)) + " de " + state(m.group(2))
                        + " para " + state(m.group(3)));
        rule("The search text must be at most (\\d+) characters",
                m -> "O texto de pesquisa pode ter no máximo " + m.group(1) + " caracteres");
        rule("The window may span at most (\\d+) years", m -> "O período pode abranger no máximo " + m.group(1) + " anos");
        rule("You are not allowed to (.+)",
                m -> "Não tem permissão para " + ACTIONS.getOrDefault(m.group(1), "fazer isto"));
        rule("The password must have between (\\d+) and (\\d+) characters",
                m -> "A palavra-passe tem de ter entre " + m.group(1) + " e " + m.group(2) + " caracteres");
        rule("The amount is more than what is still due on this subscription \\((.+)\\)",
                m -> "O valor é superior ao que ainda falta pagar nesta subscrição (" + m.group(1) + ")");
        rule("A (\\w+) plan has no validityDays: it lasts one month",
                m -> "Um plano " + planType(m.group(1)) + " não tem dias de validade: dura um mês");
        rule("A (\\w+) plan needs validityDays of at least 1",
                m -> "Num plano " + planType(m.group(1)) + ", os dias de validade têm de ser pelo menos 1");
        rule("A (\\w+) plan has no (\\w+)",
                m -> field(m.group(2)).map(f -> "Um plano " + planType(m.group(1)) + " não tem " + withoutArticle(f))
                        .orElse(null));
        rule("A (\\w+) plan needs (\\w+) of at least 1",
                m -> field(m.group(2)).map(f -> "Num plano " + planType(m.group(1)) + ", " + f + " têm de ser pelo menos 1")
                        .orElse(null));
        rule("The session has already started \\(started at (.+)\\)", m -> "A sessão já começou (começou a " + m.group(1) + ")");
        rule("The session is no longer scheduled \\(status: (.+)\\)",
                m -> "A sessão já não está agendada (estado: " + state(m.group(1)) + ")");
        rule("The session has not started yet \\(starts at (.+)\\)", m -> "A sessão ainda não começou (começa a " + m.group(1) + ")");
        rule("The short name must have (\\d+) to (\\d+) characters: lowercase letters, digits and single hyphens, not starting or "
                        + "ending with a hyphen",
                m -> "O nome curto tem de ter de " + m.group(1) + " a " + m.group(2) + " caracteres: letras minúsculas, algarismos e "
                        + "hífenes simples, sem começar nem acabar em hífen");
        rule("The short name '(.*)' is already taken", m -> "O nome curto '" + m.group(1) + "' já está ocupado");
        rule("The member already has a subscription from (\\S+) to (\\S+) that overlaps the requested period",
                m -> "O membro já tem uma subscrição de " + m.group(1) + " a " + m.group(2) + " que se sobrepõe ao período pedido");
        rule("Schedule slots overlap: (\\w+) (\\S+) and (\\w+) (\\S+)",
                m -> "Os horários sobrepõem-se: " + day(m.group(1)) + " " + m.group(2) + " e " + day(m.group(3)) + " " + m.group(4));
        rule("A slot's duration must be between 1 minute and (\\d+) hours",
                m -> "A duração de um horário tem de estar entre 1 minuto e " + m.group(1) + " horas");
    }

    private ApiMessageWebMapper() {
    }

    /** The error in the language {@code Accept-Language} prefers: Portuguese for {@code pt*}, otherwise English as it is. */
    public static ApiError localize(ApiError error, String acceptLanguage) {
        if (error.message() == null || !"pt".equals(language(acceptLanguage))) {
            return error;
        }
        return new ApiError(error.code(), toPortuguese(error.message()), error.requestId(), error.fields(), error.reason());
    }

    /** {@code en} or {@code pt}: the best match of the header among the two languages, English when it names neither or is bad. */
    public static String language(String acceptLanguage) {
        if (acceptLanguage == null || acceptLanguage.isBlank()) {
            return "en";
        }
        try {
            String match = Locale.lookupTag(Locale.LanguageRange.parse(acceptLanguage), SUPPORTED);
            return match == null ? "en" : match;
        } catch (IllegalArgumentException malformed) {
            return "en";
        }
    }

    /** The European Portuguese text of an English message, or the message itself when the table does not know it. */
    public static String toPortuguese(String english) {
        String exact = EXACT.get(english);
        if (exact != null) {
            return exact;
        }
        for (Rule rule : PATTERNS) {
            Matcher matcher = rule.pattern().matcher(english);
            if (matcher.matches()) {
                String portuguese = rule.portuguese().apply(matcher);
                if (portuguese != null) {
                    return portuguese;
                }
            }
        }
        return english;
    }

    private static void rule(String regex, Function<Matcher, String> portuguese) {
        PATTERNS.add(new Rule(Pattern.compile(regex), portuguese));
    }

    private static java.util.Optional<String> field(String name) {
        return java.util.Optional.ofNullable(FIELDS.get(name));
    }

    private static String state(String label) {
        return STATES.getOrDefault(label, label);
    }

    private static String day(String day) {
        return DAYS.getOrDefault(day, day);
    }

    private static String planType(String type) {
        return PLAN_TYPES.getOrDefault(type, type);
    }

    private static String capitalise(String text) {
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    /** "tem" or "têm", agreeing with the field's article. */
    private static String have(String field) {
        return field.startsWith("os ") || field.startsWith("as ") ? "têm" : "tem";
    }

    private static String withoutArticle(String text) {
        return text.replaceFirst("^(o|a|os|as) ", "");
    }
}
