# Site Checker API

## 🚀 Sobre o Projeto

O **Site Checker API** é um serviço de backend assíncrono projetado para verificar o status de múltiplos websites. Um usuário pode submeter uma lista de URLs e receber imediatamente um ID de tarefa. O sistema então processa cada URL em background, e o usuário pode consultar o status e os resultados da tarefa a qualquer momento.

Este projeto foi construído com foco em demonstrar uma **arquitetura de microsserviços desacoplada e orientada a eventos**, utilizando tecnologias de nuvem (AWS) simuladas localmente para desenvolvimento robusto e escalável.

O objetivo principal é destacar competências de backend, design de sistemas e familiaridade com o ecossistema AWS.

---


## 🛠️ Tecnologias Utilizadas

Este projeto utiliza um stack moderno focado em performance, escalabilidade e no ecossistema de nuvem.

* **Runtime:** [Node.js](https://nodejs.org)
    * *Por quê?* É um runtime de JavaScript assíncrono e orientado a eventos.
* **Linguagem:** [TypeScript](https://www.typescriptlang.org)
    * *Por quê?* É um superset do JavaScript que adiciona tipagem estática. Isso permite "pegar" erros em tempo de desenvolvimento (e não em produção), melhora drasticamente a manutenibilidade do código e torna a refatoração mais segura, o que é crucial em qualquer projeto sério.
* **Servidor API:** [Fastify](https://www.fastify.io)
    * *Por quê?* É um framework web para back-end de alta performance e baixo overhead, ideal para microsserviços e APIs que precisam ser rápidas.
* **Documentação da API:** [Swagger (OpenAPI)](https://swagger.io)
    * *Por quê?* O `@fastify/swagger` gera automaticamente uma documentação interativa, essencial para qualquer API.
* **Containerização:** [Docker](https://www.docker.com) & [Docker Compose](https://docs.docker.com/compose)
    * *Por quê?* Para criar um ambiente de desenvolvimento idêntico e portátil, orquestrando todos os serviços (API, Worker, Localstack) com um único comando.

### ☁️ Simulação de Nuvem (AWS)

Para desenvolver e testar uma arquitetura de nuvem sem custo e 100% local, foi utilizado o **[Localstack](https://localstack.cloud/)**:

* **Fila de Mensagens:** [AWS SQS](https://aws.amazon.com/sqs/)
    * *Por quê?* Para desacoplar a API do Worker. Se o Worker falhar, as requisições não são perdidas; elas permanecem na fila para serem processadas depois, garantindo resiliência.
* **Banco de Dados NoSQL:** [AWS DynamoDB](https://aws.amazon.com/dynamodb/)
    * *Por quê?* Pela sua alta performance e escalabilidade. Foi usado para duas tabelas (Jobs e Resultados), demonstrando um padrão de modelagem NoSQL.
* **(Bônus) Armazenamento:** [AWS S3](https://aws.amazon.com/s3/)
    * O bucket `site-checker-reports` foi criado em preparação para uma futura feature de geração de relatórios em CSV.

---

## 🏛️ Arquitetura do Sistema

O fluxo de dados é desacoplado para garantir alta disponibilidade e resiliência. A API (Fastify) nunca espera pelo trabalho pesado; ela apenas valida a entrada, registra a tarefa e a enfileira.

1.  **Requisição (`POST /v1/checks`)**:
    * O **Cliente** envia uma lista de URLs para a **API (Fastify)**.
    * A API valida a entrada (usando os schemas do Fastify).
    * Um novo "Job" é criado na tabela `CheckJobs` do **DynamoDB** com status `PENDING`.
    * Uma mensagem é enviada para a fila **SQS** para *cada* URL da lista.
    * A API responde *imediatamente* ao cliente com `HTTP 202 Accepted` e o `jobId`.

2.  **Processamento (Background)**:
    * O **Worker (worker.ts)**, um processo independente, "escuta" (long-polling) a fila SQS.
    * Ao receber mensagens, o Worker faz o `fetch` para a URL de cada mensagem.
    * Ele mede o tempo de resposta e o status (ONLINE, OFFLINE, ERROR).
    * O resultado de cada URL é salvo na tabela `CheckResults` do **DynamoDB**.
    * A mensagem é removida da fila SQS para não ser processada novamente.

3.  **Consulta (`GET /v1/checks/{jobId}`)**:
    * O **Cliente** consulta a API com o `jobId`.
    * A API busca o "Job" principal e todos os "Resultados" associados nas duas tabelas do **DynamoDB**.
    * O status e os resultados são retornados ao cliente.

---

## 🚀 Como Executar o Projeto

Graças ao Docker Compose, todo o ecossistema (API, Worker e a "nuvem" Localstack) pode ser iniciado com um único comando.

### Pré-requisitos

* [Docker](https://www.docker.com/products/docker-desktop/)
* [Node.js](https://nodejs.org/)

### Passos para Execução

1.  **Clone o repositório:**
    ```bash
    git clone https://github.com/LeoAoun/Site-Checker-API.git
    cd site-checker-api
    ```

2.  **Construa e suba os contêineres:**
    Este comando irá:
    * Construir a imagem Docker da aplicação (usando o `Dockerfile`).
    * Iniciar o `localstack`.
    * Esperar o `localstack` ficar saudável.
    * Iniciar o container `setup` para criar as tabelas e a fila.
    * Iniciar os containers da `api` e do `worker`.

    ```bash
    docker-compose up --build
    ```

---

## 📖 Uso da API

A documentação interativa completa está disponível em:
**`http://localhost:3333/docs`**

### Endpoints Principais

#### 1. Criar Job de Verificação

* **Endpoint:** `POST /v1/checks`
* **Body (JSON):**
    ```json
    {
      "urls": [
        "https://google.com",
        "https://github.com",
        "https://site-que-nao-existe-123.com"
      ]
    }
    ```
* **Resposta (`202 Accepted`):**
    ```json
    {
      "jobId": "a1b2c3d4-..."
    }
    ```

#### 2. Consultar Status do Job

* **Endpoint:** `GET /v1/checks/{jobId}`
* **Parâmetro:** `jobId` (o ID retornado pelo POST)
* **Resposta (`200 OK`):**
    ```json
    {
      "job": {
        "jobId": "a1b2c3d4-...",
        "status": "PENDING",
        "totalUrls": 3
      },
      "results": [
        {
          "jobId": "a1b2c3d4-...",
          "url": "https://google.com",
          "statusCode": 200,
          "status": "ONLINE",
          "responseTimeMs": 120
        },
        {
          "jobId": "a1b2c3d4-...",
          "url": "https://github.com",
          "statusCode": 200,
          "status": "ONLINE",
          "responseTimeMs": 133
        },
        {
          "jobId": "a1b2c3d4-...",
          "url": "https://site-que-nao-existe-123.com",
          "statusCode": 0,
          "status": "ERROR",
          "responseTimeMs": 0
        }
      ]
    }
    ```