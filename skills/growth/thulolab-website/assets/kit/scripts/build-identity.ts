#!/usr/bin/env node

import { buildIdentity } from "./lib/seo/build-identity.ts";

console.log(JSON.stringify(buildIdentity()));
