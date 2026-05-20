import { Request, Response } from 'express';
import { getCandidatesByPosition } from '../../application/services/positionService';

export const getCandidatesByPositionController = async (
    req: Request,
    res: Response,
) => {
    try {
        const positionId = parseInt(req.params.id, 10);
        if (isNaN(positionId)) {
            return res.status(400).json({ error: 'Invalid position id format' });
        }

        const candidates = await getCandidatesByPosition(positionId);
        return res.status(200).json(candidates);
    } catch (error: any) {
        if (error?.status === 404) {
            return res.status(404).json({ error: error.message });
        }
        console.error('Error fetching candidates by position:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};
