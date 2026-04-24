FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY config ./config
COPY migrations ./migrations
COPY .sequelizerc ./
COPY docker-entrypoint.sh ./
# Windows CRLF no script quebra o shebang no Linux ("no such file or directory")
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh
EXPOSE 4000
ENTRYPOINT ["/bin/sh", "./docker-entrypoint.sh"]
