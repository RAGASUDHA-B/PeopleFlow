# syntax=docker/dockerfile:1
FROM node:24-alpine AS production
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev
COPY src ./src
RUN addgroup -S peopleflow && adduser -S peopleflow -G peopleflow
USER peopleflow
EXPOSE 4000
CMD ["node", "src/server.js"]

