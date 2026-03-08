import express from 'express';
import cors from 'cors';
import {
  createCopilotEndpointExpress,
  createCopilotEndpointSingleRouteExpress,
} from '@copilotkitnext/runtime/express';
import { chatModel } from './server/shared/openai.mjs';
import { createRuntime } from './server/runtime/createRuntime.mjs';

const app = express();
const port = process.env.PORT || 8787;

app.use(cors());

app.get('/api/health', (_, res) => {
  res.json({ ok: true });
});

const runtime = createRuntime({ model: chatModel });

const multiRouteHandler = createCopilotEndpointExpress({
  runtime,
  basePath: '/api/copilotkit',
});
app.use(multiRouteHandler);

const singleRouteHandler = createCopilotEndpointSingleRouteExpress({
  runtime,
  basePath: '/api/copilotkit-single',
});
app.use(singleRouteHandler);

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
