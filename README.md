<div align="center">

# 📚 Biblioteca API

**Comparação de REST, GraphQL, gRPC e SOAP em um sistema de biblioteca**

Projeto de Trabalho de Conclusão de Curso em Ciência da Computação

**Java · Spring Boot · Docker Compose · k6**

[Sobre](#sobre-o-projeto) · [Interfaces](#interfaces-da-api) · [Execução](#como-executar) · [Testes](#testes-de-desempenho)

</div>

## Sobre o projeto

A Biblioteca API reúne quatro interfaces para um mesmo domínio, o gerenciamento de um catálogo de livros. O projeto foi desenvolvido para comparar o desempenho das APIs em diferentes cenários de carga, com variações no tamanho do payload e no tipo de operação.

As interfaces utilizam uma camada de serviço e um repositório compartilhados para as operações sobre o catálogo, como listar livros, buscar por ISBN, cadastrar, atualizar e excluir. O repositório mantém um índice por ISBN para agilizar as buscas durante os testes de carga.

## Interfaces da API

| Interface | Como o cliente interage |
| --- | --- |
| **REST** | Envia requisições HTTP para operar sobre os recursos do catálogo. |
| **GraphQL** | Usa consultas e mutações e seleciona os campos de retorno. |
| **gRPC** | Chama métodos remotos definidos em um contrato Protocol Buffers. |
| **SOAP** | Troca mensagens XML conforme o contrato do serviço. |

## Como executar

### Pela IDE

Abra o projeto em uma IDE com suporte a Java e aguarde a importação das dependências. Abra a classe `BibliotecaApplication` e clique em **Run** ao lado do método `main` para iniciar a aplicação.

### Com Docker Compose

Com o Docker e o Docker Compose instalados, abra o terminal na raiz do repositório e execute:

```sh
docker compose up --build
```

As portas publicadas podem ser consultadas no [docker-compose.yml](docker-compose.yml) ou com:

```sh
docker compose ps
```

Para encerrar a execução, pressione `Ctrl+C` no terminal em que o Compose está rodando e execute `docker compose down`.

## Testes de desempenho

Os scripts do [k6](k6-tests/) reproduzem os três cenários de carga do projeto.

| Cenário | Script |
| --- | --- |
| A · Payload pequeno | [teste-a-payload-pequeno.js](k6-tests/teste-a-payload-pequeno.js) |
| B · Payload grande | [teste-b-payload-grande.js](k6-tests/teste-b-payload-grande.js) |
| C · Operação de escrita | [teste-c-operacao-escrita.js](k6-tests/teste-c-operacao-escrita.js) |

Com a aplicação em execução e o k6 instalado, confira nos scripts os endereços e parâmetros utilizados. Execute um cenário por vez a partir da raiz do projeto:

```sh
k6 run k6-tests/teste-a-payload-pequeno.js
k6 run k6-tests/teste-b-payload-grande.js
k6 run k6-tests/teste-c-operacao-escrita.js
```

## Onde encontrar o código

| Caminho | Conteúdo |
| --- | --- |
| [src/main/java/br/edu/uri/biblioteca](src/main/java/br/edu/uri/biblioteca) | Implementações da API, serviço e repositório de livros |
| [src/main/proto/biblioteca.proto](src/main/proto/biblioteca.proto) | Contrato gRPC em Protocol Buffers |
| [k6-tests](k6-tests/) | Scripts de teste de carga |
| [Dockerfile](Dockerfile) e [docker-compose.yml](docker-compose.yml) | Build da imagem e execução com Docker Compose |

## Autora

**Nicolle Poltosi** · [GitHub](https://github.com/NicolleMP)
