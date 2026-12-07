import http from 'k6/http';
import grpc from 'k6/net/grpc';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const client = new grpc.Client();
client.load(['../src/main/proto'], 'biblioteca.proto');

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

export default function () {

    // REST
    if (PROTOCOLO === 'REST') {

        const res = http.get(
            'http://localhost:8080/livros'
        );

        check(res, {
            'status é 200': (r) => r.status === 200,
        });
    }

    // GRAPHQL
    else if (PROTOCOLO === 'GRAPHQL') {

        const query = JSON.stringify({
            query: `
                query {
                    listarLivros {
                        id
                        titulo
                        isbn
                        anoPublicacao
                        autor {
                            id
                            nome
                            nacionalidade
                        }
                    }
                }
            `
        });

        const res = http.post(
            'http://localhost:8080/graphql',
            query,
            {
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );

        check(res, {
            'status é 200': (r) => r.status === 200,
        });
    }

    // SOAP
    else if (PROTOCOLO === 'SOAP') {

        const soapEnvelope = `
            <soapenv:Envelope
                xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                xmlns:soap="http://uri.edu.br/biblioteca/soap">

                <soapenv:Header/>

                <soapenv:Body>
                    <soap:ListarLivrosRequest/>
                </soapenv:Body>

            </soapenv:Envelope>
        `;

        const res = http.post(
            'http://localhost:8080/ws',
            soapEnvelope,
            {
                headers: {
                    'Content-Type': 'text/xml',
                },
            }
        );

        check(res, {
            'status é 200': (r) => r.status === 200,
        });
    }

    // gRPC
    else if (PROTOCOLO === 'GRPC') {

        if (__ITER === 0) {
            client.connect(
                'localhost:9090',
                { plaintext: true }
            );
        }

        let failed = false;

        try {
            const res = client.invoke(
                'Biblioteca.LivroGrpcService/ListarLivros',
                {}
            );

            grpcRequests.add(1);

            const success =
                res && res.status === grpc.StatusOK;
            check(res, {
                'status é OK': () => success,
            });

            failed = !success;

        } catch (err) {
            grpcRequests.add(1);
            failed = true;

            check(null, {
                'status é OK': () => false,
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