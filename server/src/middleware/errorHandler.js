function notFoundHandler(_request, _response, next) {
  const error = new Error('Route not found.')
  error.status = 404
  error.code = 'NOT_FOUND'
  next(error)
}

function errorHandler(error, _request, response, _next) {
  const errorStatus = error.status || error.statusCode
  const status = Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus < 600
    ? errorStatus
    : 500
  const isProduction = process.env.NODE_ENV === 'production'
  const message = status >= 500 && isProduction
    ? 'Internal server error.'
    : error.message || 'Internal server error.'

  if (status >= 500) {
    console.error(isProduction ? 'Unhandled request error.' : error)
  }

  response.status(status).json({
    error: {
      code: error.code || (status === 404 ? 'NOT_FOUND' : status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
      message,
    },
  })
}

module.exports = { notFoundHandler, errorHandler }
