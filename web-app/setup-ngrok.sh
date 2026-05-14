#!/bin/bash
echo "=========================================="
echo "ngrok Setup Script"
echo "=========================================="
echo ""
echo "Please paste your ngrok authtoken below:"
echo "(You can find it at: https://dashboard.ngrok.com/get-started/your-authtoken)"
echo ""
read -p "Authtoken: " authtoken
echo ""
echo "Adding authtoken..."
npx ngrok config add-authtoken "$authtoken"
echo ""
echo "Starting ngrok..."
echo "Your ngrok URL will appear below. Press Ctrl+C to stop."
echo ""
npx ngrok http 3000
