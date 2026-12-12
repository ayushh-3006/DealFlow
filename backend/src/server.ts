import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.PORT, () => {
  console.log(`DealFlow API running on port ${env.PORT} (${env.NODE_ENV})`);
});
