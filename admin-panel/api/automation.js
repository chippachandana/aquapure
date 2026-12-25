import { claimDailyPost, reportDailyPost, requireAutomationKey } from '../server/automation.js';
import { db } from '../server/firebase.js';
import { actionHandler } from '../server/http.js';

export default actionHandler(requireAutomationKey, {
  claim: (_caller, body) => claimDailyPost(db(), { publish: body.publish === true }),
  report: (_caller, body) => reportDailyPost(db(), body),
});
