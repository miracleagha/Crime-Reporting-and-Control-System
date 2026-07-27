FROM node:20-alpine

WORKDIR /app

# Install production deps first for better layer caching
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

# Copy source
COPY . .

# Ensure uploads directory exists
RUN mkdir -p uploads/reports

EXPOSE 8000

CMD ["node", "src/server.js"]
