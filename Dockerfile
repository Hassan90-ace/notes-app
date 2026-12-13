# Step 1: build the Vue frontend
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Step 2: run the Express backend, which also serves the built frontend
FROM node:22-slim
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --omit=dev
COPY backend/ ./
COPY --from=frontend /app/frontend/dist /app/frontend/dist

ENV PORT=3000
ENV DB_FILE=/app/data/notes.db
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["node", "server.js"]
