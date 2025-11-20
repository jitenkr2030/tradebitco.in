#!/bin/bash
cd /workspace/tradebitco.in
# Remove the old .ts test files that have been renamed to .tsx
rm -f src/integration/__tests__/navigation.test.ts
rm -f src/integration/__tests__/api-documentation.test.ts
echo "Old .ts test files removed successfully"