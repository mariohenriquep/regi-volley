package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.GetSessionDetailsQuery;
import com.regivolley.api.application.result.SessionDetails;

/** Issue #124: a member opens a session to see who is coming, who coaches it and the staff's note. */
public interface GetSessionDetailsUseCase extends UseCase<GetSessionDetailsQuery, SessionDetails> {
}
