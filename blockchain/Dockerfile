FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache python3 make g++
COPY package.json ./
RUN npm install --legacy-peer-deps --no-optional

COPY . .

CMD ["npx", "hardhat", "node", "--hostname", "0.0.0.0"]
