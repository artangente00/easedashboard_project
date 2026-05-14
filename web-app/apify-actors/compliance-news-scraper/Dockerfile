FROM apify/actor-node-playwright-chrome:22

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm --quiet set progress=false \
    && npm install --only=prod --no-optional \
    && echo "Installed NPM packages:" \
    && npm list --depth=0 || true

# Copy source code
COPY . ./




