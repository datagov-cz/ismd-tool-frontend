module.exports = {
  api: {
    input: 'http://localhost:8081/popisujeme/v3/api-docs',
    output: {
      target: './src/api/generated.ts',
      client: 'react-query',
      mode: 'single',
      httpClient: 'axios',
      formatter: 'prettier',
      override: {
        mutator: {
          path: './src/axios-instance.ts',
          name: 'axiosInstance',
        },
        formData: true,
      },
    },
  },
};
