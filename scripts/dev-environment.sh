#!/bin/bash
# Multi-Environment Development Script
# Handles: Local CLI -> GitHub -> Cloudflare Wrangler Deploy
#
# Usage: ./scripts/dev-environment.sh [mode]
#   modes: local, push, deploy, all

set -e

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

log() {
    echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js is not installed"
        return 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        error "npm is not installed"
        return 1
    fi
    
    # Check git
    if ! command -v git &> /dev/null; then
        error "git is not installed"
        return 1
    fi
    
    # Check wrangler
    if ! command -v npx &> /dev/null; then
        error "npx is not installed"
        return 1
    fi
    
    # Check .env file
    if [ ! -f "$PROJECT_DIR/.env" ]; then
        warn ".env file not found - checking for ADMIN_KEY..."
        if [ -z "${ADMIN_KEY}" ]; then
            error "ADMIN_KEY environment variable not set"
            return 1
        fi
    fi
    
    log "Prerequisites check passed"
}

# Local development mode
mode_local() {
    log "Starting local development mode..."
    check_prerequisites
    cd "$PROJECT_DIR"
    node server.js
}

# Git push mode
mode_push() {
    log "Pushing to GitHub..."
    check_prerequisites
    
    cd "$PROJECT_DIR"
    
    # Add GitHub remote if not configured
    if [ -z "$(git remote 2>/dev/null)" ]; then
        warn "No GitHub remote configured"
        echo "Enter GitHub remote URL (https://github.com/username/repo.git):"
        read -r remote_url
        git remote add origin "$remote_url"
    fi
    
    # Push to main
    git push origin main
    log "Successfully pushed to GitHub"
}

# Cloudflare deploy mode
mode_deploy() {
    log "Deploying to Cloudflare Workers..."
    check_prerequisites
    
    cd "$PROJECT_DIR"
    
    # Try to deploy with wrangler
    if [ -n "${CLOUDFLARE_API_TOKEN}" ]; then
        npx wrangler deploy
        log "Successfully deployed to Cloudflare Workers"
    else
        warn "CLOUDFLARE_API_TOKEN not set - skipping Workers deploy"
        warn "To deploy, set CLOUDFLARE_API_TOKEN in your .bashrc or environment"
        warn "Alternatively, the site is already deployed at: https://msab7-ke.miraikaguta4.workers.dev"
    fi
}

# Full workflow mode
mode_all() {
    log "Starting full development workflow..."
    mode_local &
    LOCAL_PID=$!
    
    # Wait a moment for local server to start
    sleep 3
    
    mode_push
    local push_status=$?
    
    wait $LOCAL_PID
    
    mode_deploy
    
    log "Full workflow completed"
}

# Main entry point
case "${1:-all}" in
    local)
        mode_local
        ;;
    push)
        mode_push
        ;;
    deploy)
        mode_deploy
        ;;
    all)
        mode_all
        ;;
    *)
        echo "Usage: $0 {local|push|deploy|all}"
        echo "  local   - Start local development server"
        echo "  push    - Push to GitHub"
        echo "  deploy  - Deploy to Cloudflare Workers"
        echo "  all     - Full workflow (local + push + deploy)"
        exit 1
        ;;
esac
