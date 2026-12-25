FROM node:26-alpine
WORKDIR /app

# copy package files first, so Docker can reuse the install step
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# don't run as root
USER node
EXPOSE 8080
CMD ["node", "server.js"]