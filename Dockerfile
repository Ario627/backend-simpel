FROM node:25.2.1-alpine3.22

WORKDIR /app

COPY package*.json ./

RUN npm instal

COPY . .

EXPOSE 3000

CMD ["npm", "start" ]
