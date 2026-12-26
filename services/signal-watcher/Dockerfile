FROM node:24-alpine
RUN mkdir /data && chown node:node /data
COPY dist/main.js /app/main.js
USER node
ENV STORE_PATH=/data/outbox.db NODE_OPTIONS=--max-old-space-size=64
CMD ["node", "/app/main.js"]
