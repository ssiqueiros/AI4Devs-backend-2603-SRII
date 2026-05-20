import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface UpdateStageInput {
    candidateId: number;
    applicationId: number;
    newInterviewStepId: number;
}

export const updateCandidateStage = async (input: UpdateStageInput) => {
    const application = await loadApplicationOwnedBy(
        input.applicationId,
        input.candidateId,
    );
    await ensureStepBelongsToFlow(
        input.newInterviewStepId,
        application.position.interviewFlowId,
    );

    const updated = await prisma.application.update({
        where: { id: input.applicationId },
        data: { currentInterviewStep: input.newInterviewStepId },
        include: {
            interviewStep: { select: { id: true, name: true } },
        },
    });

    return {
        applicationId: updated.id,
        candidateId: updated.candidateId,
        positionId: updated.positionId,
        currentInterviewStep: {
            id: updated.interviewStep.id,
            name: updated.interviewStep.name,
        },
    };
};

const loadApplicationOwnedBy = async (
    applicationId: number,
    candidateId: number,
) => {
    const application = await prisma.application.findUnique({
        where: { id: applicationId },
        include: {
            position: { select: { interviewFlowId: true } },
        },
    });

    if (!application) {
        throw httpError(404, `Application ${applicationId} not found`);
    }
    if (application.candidateId !== candidateId) {
        throw httpError(
            403,
            `Application ${applicationId} does not belong to candidate ${candidateId}`,
        );
    }
    return application;
};

const ensureStepBelongsToFlow = async (
    stepId: number,
    interviewFlowId: number,
) => {
    const step = await prisma.interviewStep.findUnique({
        where: { id: stepId },
        select: { id: true, interviewFlowId: true },
    });

    if (!step) {
        throw httpError(404, `InterviewStep ${stepId} not found`);
    }
    if (step.interviewFlowId !== interviewFlowId) {
        throw httpError(
            400,
            `InterviewStep ${stepId} does not belong to the interview flow of this position`,
        );
    }
};

const httpError = (status: number, message: string): Error => {
    const error = new Error(message);
    (error as any).status = status;
    return error;
};
