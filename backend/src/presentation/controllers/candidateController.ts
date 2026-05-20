import { Request, Response } from 'express';
import { addCandidate, findCandidateById } from '../../application/services/candidateService';
import { updateCandidateStage } from '../../application/services/applicationService';

export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const updateCandidateStageController = async (req: Request, res: Response) => {
    try {
        const candidateId = parseInt(req.params.id, 10);
        if (isNaN(candidateId)) {
            return res.status(400).json({ error: 'Invalid candidate id format' });
        }

        const { applicationId, newInterviewStepId } = req.body ?? {};
        if (!isPositiveInt(applicationId) || !isPositiveInt(newInterviewStepId)) {
            return res.status(400).json({
                error: 'Body must include numeric applicationId and newInterviewStepId',
            });
        }

        const result = await updateCandidateStage({
            candidateId,
            applicationId,
            newInterviewStepId,
        });
        return res.status(200).json(result);
    } catch (error: any) {
        if (error?.status) {
            return res.status(error.status).json({ error: error.message });
        }
        console.error('Error updating candidate stage:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const isPositiveInt = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value > 0;

export { addCandidate };