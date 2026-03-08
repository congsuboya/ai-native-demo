import { CopilotRuntime, InMemoryAgentRunner } from '@copilotkitnext/runtime';
import { createDefaultAgent } from '../agents/defaultAgent.mjs';
import { createPlanTripAction } from '../actions/planTrip.mjs';
import { createQueryDemoDataAction } from '../actions/queryDemoData.mjs';
import { createResearchOutlineAction } from '../actions/generateResearchOutline.mjs';
import { createSummarizeUrlAction } from '../actions/summarizeUrl.mjs';

export function createRuntime({ model }) {
  const agent = createDefaultAgent({ model });

  return new CopilotRuntime({
    agents: {
      default: agent,
    },
    runner: new InMemoryAgentRunner(),
    actions: () => [
      createSummarizeUrlAction(),
      createQueryDemoDataAction(),
      createResearchOutlineAction(),
      createPlanTripAction(),
    ],
  });
}
