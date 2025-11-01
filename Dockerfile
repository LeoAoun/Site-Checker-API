FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Comando de "build" do esbuild (se tivéssemos)
# Não precisamos, pois 'tsx' roda o TypeScript direto.

# A imagem final é a própria 'builder'
# (Não vamos fazer um estágio de "produção" para manter o 'tsx')

# Porta que a API expõe
EXPOSE 3333

# O 'CMD' é um placeholder, nós vamos definir o comando
# real dentro do 'docker-compose.yml'
CMD [ "node" ]