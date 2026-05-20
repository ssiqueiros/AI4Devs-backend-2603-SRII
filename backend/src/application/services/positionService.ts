import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface CandidateInProcess {
    candidateId: number;
    applicationId: number;
    fullName: string;
    currentInterviewStep: string;
    averageScore: number | null;
}

export const getCandidatesByPosition = async (
    positionId: number,
): Promise<CandidateInProcess[]> => {
    const position = await prisma.position.findUnique({
        where: { id: positionId },
        select: { id: true },
    });
    if (!position) {
        const error = new Error(`Position with id ${positionId} not found`);
        (error as any).status = 404;
        throw error;
    }

    const applications = await prisma.application.findMany({
        where: { positionId },
        include: {
            candidate: {
                select: { id: true, firstName: true, lastName: true },
            },
            interviewStep: {
                select: { name: true },
            },
            interviews: {
                select: { score: true },
            },
        },
    });

    return applications.map((app) => ({
        candidateId: app.candidate.id,
        applicationId: app.id,
        fullName: `${app.candidate.firstName} ${app.candidate.lastName}`,
        currentInterviewStep: app.interviewStep.name,
        averageScore: computeAverageScore(app.interviews),
    }));
};

const computeAverageScore = (
    interviews: { score: number | null }[],
): number | null => {
    const scores = interviews
        .map((i) => i.score)
        .filter((s): s is number => s !== null && s !== undefined);

    if (scores.length === 0) return null;
    const total = scores.reduce((sum, s) => sum + s, 0);
    return total / scores.length;
};
