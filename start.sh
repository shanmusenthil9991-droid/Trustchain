#!/bin/bash
echo ""
echo " ===================================================="
echo "  TrustChain — Starting Backend Server"
echo " ===================================================="
echo ""

cd "$(dirname "$0")/backend"

if [ ! -d "node_modules" ]; then
  echo " Installing dependencies..."
  npm install
  echo ""
fi

echo " Seeding demo data..."
node utils/seedData.js
echo ""

echo " Starting TrustChain server..."
echo " Open http://localhost:5000 in your browser"
echo ""
npm start
