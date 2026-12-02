package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.RemoveSessionNoteCommand;

/** Issue #124: the session's coach or an administrator removes the session's note. */
public interface RemoveSessionNoteUseCase extends UseCase<RemoveSessionNoteCommand, Void> {
}
