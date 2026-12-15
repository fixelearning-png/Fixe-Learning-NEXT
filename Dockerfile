FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx next build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "npx tsx scripts/migrate.ts up && if [ \"$RUN_SEED\" = \"1\" ]; then npx tsx scripts/seed.ts; fi && npx next start -p ${PORT:-3000}"]
