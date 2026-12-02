package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.WriteSessionNoteCommand;
import com.regivolley.api.application.result.SessionNoteDetails;

/** Issue #124: the session's coach or an administrator writes the session's note. */
public interface WriteSessionNoteUseCase extends UseCase<WriteSessionNoteCommand, SessionNoteDetails> {
}
