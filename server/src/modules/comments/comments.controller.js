function createCommentsController({ commentsService }) {
  return {
    list: async (request, response) => {
      const result = await commentsService.list(request.params.incidentId, request.query)
      response.status(200).json(result)
    },
    create: async (request, response) => {
      const comment = await commentsService.create(request.params.incidentId, request.body, request.user)
      response.status(201).json({ comment })
    },
  }
}

module.exports = { createCommentsController }
