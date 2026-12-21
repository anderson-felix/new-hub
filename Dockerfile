# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./
COPY code-engines/package.json code-engines/package-lock.json code-engines/install.cjs ./code-engines/

# Install dependencies
RUN npm ci --legacy-peer-deps && npm run engines:install

# Copy application source
COPY . .

# Build the application
RUN npm run build

# Stage 2: Runtime
FROM nginx:alpine

# Copy built application from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 8080 (required by AWS App Runner)
EXPOSE 8080

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
