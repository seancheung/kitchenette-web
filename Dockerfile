FROM node:22-alpine AS build
WORKDIR /project
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:latest
ENV API_UPSTREAM=http://kitchenette-server:8080
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /project/dist /usr/share/nginx/html
EXPOSE 80
