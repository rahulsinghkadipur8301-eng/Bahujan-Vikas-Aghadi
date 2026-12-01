import 'dotenv/config';
import express from 'express';
import { createMembershipApiRouter } from '../src/server/membershipApiRouter.ts';
import { createOpsApiRouter } from '../src/server/opsRouter.ts';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

const membershipApi = createMembershipApiRouter();
app.use('/api/memberships', membershipApi.router);
app.use('/api/ops', createOpsApiRouter());

export default app;
