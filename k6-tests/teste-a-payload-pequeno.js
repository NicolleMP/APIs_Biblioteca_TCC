import http from 'k6/http';
import grpc from 'k6/net/grpc';
import { check } from 'k6';
import { Rate } from 'k6/metrics';

// Cliente gRPC
const client = new grpc.Client();
client.load(['../src/main/proto'], 'biblioteca.proto');

// Métrica personalizada para contabilizar falhas gRPC
const grpcReqFailed = new Rate('grpc_req_failed');

export const options = {
    stages: [
        { duration: '30s', target: 100 }, // Rampa de 0 para 100 VUs
        { duration: '1m',  target: 100 }, // Mantém 100 VUs
        { duration: '30s', target: 500 }, // Rampa de 100 para 500 VUs
        { duration: '1m',  target: 500 }, // Mantém 500 VUs
        { duration: '30s', target: 0 },   // Desaceleração
    ],

    thresholds: {
        checks: ['rate>0.99'],
        http_req_failed: ['rate<0.01'],
        grpc_req_failed: ['rate<0.01'],
    },
};

const PROTOCOLO = __ENV.PROTOCOLO || 'REST';

export default function () {

    // =========================================================
    // REST
    // =========================================================
    if (PROTOCOLO === 'REST') {

        const res = http.get(
            'http://localhost:8080/livros/1'
        );

        check(res, {
            'status é 200': (r) => r.status === 200,
        });
    }

        // =========================================================
        // GraphQL
    // =========================================================
    else if (PROTOCOLO === 'GRAPHQL') {

        const query = JSON.stringify({
            query: `
                query {
                    buscarLivroPorId(id: 1) {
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
            `,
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
                    <soap:BuscarLivroPorIdRequest>
                        <soap:id>1</soap:id>
                    </soap:BuscarLivroPorIdRequest>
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

        // =========================================================
        // gRPC
    // =========================================================
    else if (PROTOCOLO === 'GRPC') {

        // Cada VU estabelece sua conexão apenas na primeira iteração
        if (__ITER === 0) {
            client.connect(
                'localhost:9090',
                { plaintext: true }
            );
        }

        let failed = false;

        try {
            const res = client.invoke(
                'Biblioteca.LivroGrpcService/BuscarLivroPorId',
                { id: 1 }
            );

            const success =
                res && res.status === grpc.StatusOK;

            check(res, {
                'status é OK': () => success,
            });

            failed = !success;

        } catch (err) {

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