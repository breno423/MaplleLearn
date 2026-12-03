# Estágio 1: Build da aplicação Vite + React + TypeScript
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Variáveis públicas injetadas em tempo de build pelo Vite
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_ASSETS_BASE_URL
ARG VITE_AWS_RUM_APP_ID
ARG VITE_AWS_RUM_IDENTITY_POOL_ID
ARG VITE_AWS_RUM_REGION=sa-east-1
ENV VITE_ASSETS_BASE_URL=$VITE_ASSETS_BASE_URL
ENV VITE_AWS_RUM_APP_ID=$VITE_AWS_RUM_APP_ID
ENV VITE_AWS_RUM_IDENTITY_POOL_ID=$VITE_AWS_RUM_IDENTITY_POOL_ID
ENV VITE_AWS_RUM_REGION=$VITE_AWS_RUM_REGION
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

RUN npm run build

# Estágio 2: Servidor web de produção (Nginx)
FROM nginx:1.27-alpine AS production

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]