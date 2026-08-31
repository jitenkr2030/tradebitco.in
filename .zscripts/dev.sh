#!/bin/bash
cd /home/z/my-project
NODE_OPTIONS='--max-old-space-size=2048' npx next dev --port 3000 --turbopack 2>&1 | tee /home/z/my-project/dev.log
