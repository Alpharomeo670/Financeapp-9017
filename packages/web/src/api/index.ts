import { Hono } from 'hono';
import { cors } from "hono/cors";
import { news } from "./routes/news";
import { market } from "./routes/market";
import { calendar } from "./routes/calendar";
import { analysis } from "./routes/analysis";
import { report } from "./routes/report";
import { scorecard } from "./routes/scorecard";

const app = new Hono()
  .basePath('api')
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true }))
  .get('/health', (c) => c.json({ status: 'ok' }, 200))
  .route('/news', news)
  .route('/market', market)
  .route('/calendar', calendar)
  .route('/analysis', analysis)
  .route('/report', report)
  .route('/scorecard', scorecard);

export type AppType = typeof app;
export default app;
