import http from 'k6/http';
import grpc from 'k6/net/grpc';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const client = new grpc.Client();
client.load(['../src/main/proto'], 'biblioteca.proto');

// Métricas específicas para gRPC
const grpcRequests = new Counter('grpc_requests');
const grpcReqFailed = new Rate('grpc_req_failed');

export const options = {
    stages: [
        { duration: '30s', target: 100 },
        { duration: '1m',  target: 100 },
        { duration: '30s', target: 500 },
        { duration: '1m',  target: 500 },
        { duration: '30s', target: 0 },
    ],

    thresholds: {
        checks: ['rate>0.99'],
        http_req_failed: ['rate<0.01'],
        grpc_req_failed: ['rate<0.01'],
    },
};

const PROTOCOLO = __ENV.PROTOCOLO || 'REST';

function gerarIsbn() {
    return `978-${Date.now()}-${__VU}-${__ITER}`;
}

export default function () {

    const isbn = gerarIsbn();

    // =========================================================
    // REST
    // =========================================================
    if (PROTOCOLO === 'REST') {

        const payload = JSON.stringify({
            titulo: `Livro REST k6 ${__VU}-${__ITER}`,
            isbn: isbn,
            anoPublicacao: 2026,
            autor: {
                nome: 'Autor REST',
                nacionalidade: 'Brasileira',
            },
        });

        const res = http.post(
            'http://localhost:8080/livros',
            payload,
            {
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );

        check(res, {
            'livro criado com sucesso': (r) => {
                if (r.status !== 201) {
                    return false;
                }

                try {
                    return JSON.parse(r.body).id !== undefined;
                } catch (_) {
                    return false;
                }
            },
        });
    }

        // =========================================================
        // GRAPHQL
    // =========================================================
    else if (PROTOCOLO === 'GRAPHQL') {

        const mutation = `
            mutation CriarLivro($input: LivroInput!) {
                criarLivro(input: $input) {
                    id
                    titulo
                    isbn
                    anoPublicacao
                    autor {
                        nome
                        nacionalidade
                    }
                }
            }
        `;

        const payload = JSON.stringify({
            query: mutation,
            variables: {
                input: {
                    titulo: `Livro GraphQL k6 ${__VU}-${__ITER}`,
                    isbn: isbn,
                    anoPublicacao: 2026,
                    autor: {
                        nome: 'Autor GraphQL',
                        nacionalidade: 'Brasileira',
                    },
                },
            },
        });

        const res = http.post(
            'http://localhost:8080/graphql',
            payload,
            {
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );

        check(res, {
            'livro criado com sucesso': (r) => {
                if (r.status !== 200) {
                    return false;
                }

                try {
                    const body = JSON.parse(r.body);

                    return (
                        !body.errors &&
                        body.data &&
                        body.data.criarLivro &&
                        body.data.criarLivro.id !== undefined
                    );
                } catch (_) {
                    return false;
                }
            },
        });
    }

        // =========================================================
        // SOAP
    // =========================================================
    else if (PROTOCOLO === 'SOAP') {

        const soapEnvelope = `
            <soapenv:Envelope
                xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                xmlns:soap="http://uri.edu.br/biblioteca/soap">

                <soapenv:Header/>

                <soapenv:Body>
                    <soap:CriarLivroRequest>
                        <soap:titulo>Livro SOAP k6 ${__VU}-${__ITER}</soap:titulo>
                        <soap:isbn>${isbn}</soap:isbn>
                        <soap:anoPublicacao>2026</soap:anoPublicacao>
                        <soap:autor>
                            <soap:nome>Autor SOAP</soap:nome>
                            <soap:nacionalidade>Brasileira</soap:nacionalidade>
                        </soap:autor>
                    </soap:CriarLivroRequest>
                </soapenv:Body>

            </soapenv:Envelope>
        `;

        const res = http.post(
            'http://localhost:8080/ws',
            soapEnvelope,
            {
                headers: {
                    'Content-Type': 'text/xml;charset=UTF-8',
                    'SOAPAction': '',
                },
            }
        );

        check(res, {
            'livro criado com sucesso': (r) =>
                r.status === 200 &&
                r.body.includes('CriarLivroResponse'),
        });
    }

        // =========================================================
        // gRPC
    // =========================================================
    else if (PROTOCOLO === 'GRPC') {

        // Uma conexão persistente por VU
        if (__ITER === 0) {
            client.connect(
                'localhost:9090',
                { plaintext: true }
            );
        }

        const payload = {
            titulo: `Livro gRPC k6 ${__VU}-${__ITER}`,
            isbn: isbn,
            anoPublicacao: 2026,
            autor: {
                nome: 'Autor gRPC',
                nacionalidade: 'Brasileira',
            },
        };

        let failed = false;

        try {

            const res = client.invoke(
                'Biblioteca.LivroGrpcService/CriarLivro',
                payload
            );

            grpcRequests.add(1);

            const success =
                res &&
                res.status === grpc.StatusOK &&
                res.message &&
                res.message.id !== undefined;

            check(res, {
                'livro criado com sucesso': () => success,
            });

            failed = !success;

        } catch (_) {

            grpcRequests.add(1);
            failed = true;

            check(null, {
                'livro criado com sucesso': () => false,
            });
        }

        grpcReqFailed.add(failed);
    }

    else {
        throw new Error(
            `Protocolo inválido: ${PROTOCOLO}`
        );
    }
}