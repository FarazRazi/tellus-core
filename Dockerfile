FROM node:18-alpine

WORKDIR /usr/src/app

# Install dependencies first (caching layer)
COPY package*.json ./
RUN npm install

# Copy source
COPY . .

# Build TypeScript
RUN npm run build

# Install migration tool globally for easy CLI access
RUN npm install -g knex

EXPOSE 3000

# Start command
CMD ["npm", "start"]
