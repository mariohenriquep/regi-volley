package com.regivolley.api.application.usecase;

import com.regivolley.api.application.command.MyDataExportQuery;
import com.regivolley.api.application.result.MemberDataExport;

/** RGPD access and portability: a member downloads everything the association holds about them. */
public interface ExportMyDataUseCase extends UseCase<MyDataExportQuery, MemberDataExport> {
}
