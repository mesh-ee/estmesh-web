# Use official Node.js LTS image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install all dependencies (including devDependencies for build)
RUN npm install

# Copy the rest of the application code
COPY . .

# Build the SvelteKit app (if using adapter-node, this will output to .svelte-kit or build)
RUN npm run build

# Optionally prune devDependencies after build for smaller image
# RUN npm prune --production

# Expose the port the app runs on (default 3000 for SvelteKit/node)
EXPOSE 3000

# Start the Node server (assumes adapter-node is used)
CMD ["node", "build"]
