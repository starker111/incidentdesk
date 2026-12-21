function createUsersController({ userService }) {
  return {
    list: async (_request, response) => {
      const users = await userService.listUsers()
      response.status(200).json({ users })
    },
    updateRole: async (request, response) => {
      const user = await userService.updateRole(request.params.userId, request.body?.role)
      response.status(200).json({ user })
    },
  }
}

module.exports = { createUsersController }
