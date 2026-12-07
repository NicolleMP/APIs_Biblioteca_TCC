package br.edu.uri.biblioteca.graphql.exception;

import br.edu.uri.biblioteca.exception.IsbnDuplicadoException;
import graphql.GraphQLError;
import graphql.GraphqlErrorBuilder;
import graphql.schema.DataFetchingEnvironment;
import org.springframework.graphql.execution.DataFetcherExceptionResolverAdapter;
import org.springframework.stereotype.Component;

import java.util.NoSuchElementException;

@Component
public class LivroGraphQLExceptionResolver
        extends DataFetcherExceptionResolverAdapter {

    @Override
    protected GraphQLError resolveToSingleError(
            Throwable ex,
            DataFetchingEnvironment env) {

        if (ex instanceof NoSuchElementException ||
                ex instanceof IsbnDuplicadoException) {

            return GraphqlErrorBuilder.newError(env)
                    .message(ex.getMessage())
                    .build();
        }

        return null;
    }
}