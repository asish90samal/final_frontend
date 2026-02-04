import axios from "axios";

/**
 * =========================================================
 * SINGLE AXIOS INSTANCE
 * =========================================================
 */
const api = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
  withCredentials: true,
});

/**
 * =========================================================
 * RESPONSE INTERCEPTOR
 * =========================================================
 */
api.interceptors.response.use(
  (response) => {
    console.log(
      `✅ ${response.config.method?.toUpperCase()} ${response.config.url}`,
      response.data
    );
    return response;
  },
  (error) => {
    console.error(
      `❌ ${error.config?.method?.toUpperCase()} ${error.config?.url}`,
      error.response?.data || error.message
    );
    return Promise.reject(error);
  }
);

/**
 * =========================================================
 * PORTFOLIO APIs
 * =========================================================
 */
export const portfolioAPI = {
  getAll: () => api.get("/portfolios"),

  create: (name, amount) =>
    api.post(`/portfolios?name=${encodeURIComponent(name)}&amount=${amount}`),

  addFunds: (id, amount) =>
    api.post(`/portfolios/${id}/add-funds?amount=${amount}`),

  withdrawFunds: (id, amount) =>
    api.post(`/portfolios/${id}/withdraw-funds?amount=${amount}`),

  delete: (id) => api.delete(`/portfolios/${id}`),

  getHoldings: (id) => api.get(`/portfolios/${id}/holdings`),

  getPnL: (id) => api.get(`/portfolio/${id}/pnl`),

  getStatement: (id) =>
    api.get(`/portfolios/statement/csv/${id}`, {
      responseType: "blob",
    }),
};

/**
 * =========================================================
 * TRADE APIs (LIVE + MANUAL PRICE)
 * =========================================================
 */
export const tradeAPI = {
  buy: (portfolioId, symbol, quantity, price) => {
    let url = `/trades/buy?portfolioId=${portfolioId}&symbol=${encodeURIComponent(
      symbol
    )}&quantity=${quantity}`;

    if (price !== undefined && price !== null) {
      url += `&price=${Number(price)}`;
    }

    return api.post(url);
  },

  sell: (portfolioId, symbol, quantity, price) => {
    let url = `/trades/sell?portfolioId=${portfolioId}&symbol=${encodeURIComponent(
      symbol
    )}&quantity=${quantity}`;

    if (price !== undefined && price !== null) {
      url += `&price=${Number(price)}`;
    }

    return api.post(url);
  },

  getHistory: (portfolioId) =>
    api.get(`/trades/portfolio/${portfolioId}`),
};

/**
 * =========================================================
 * MARKET APIs
 * =========================================================
 */
export const marketAPI = {
  getLivePrice: (symbol) =>
    api.get(`/market/live?symbol=${encodeURIComponent(symbol)}`),
};

/**
 * =========================================================
 * ANALYTICS APIs
 * =========================================================
 */
export const analyticsAPI = {
  getHealthById: (portfolioId) =>
    api.post(`/portfolio/${portfolioId}/health`),

  getRiskById: (portfolioId) =>
    api.post(`/portfolio/${portfolioId}/risk`),

  getHealth: (holdings) =>
    api.post("/portfolio/health", { holdings }),

  getRisk: (holdings) =>
    api.post("/portfolio/risk", { holdings }),

  getDiversity: (holdings) =>
    api.post("/portfolio/diversity", { holdings }),

  whatIf: (symbol, amount, date) =>
    api.post("/portfolio/what-if", {
      symbol,
      amount,
      date,
    }),

  getDiversityCSV: (portfolioId) =>
    api.get(`/portfolio/diversity/csv/${portfolioId}`, {
      responseType: "blob",
    }),
};

/**
 * =========================================================
 * AI APIs
 * =========================================================
 */
export const aiAPI = {
  chat: (question, holdings) =>
    api.post("/portfolio/ai-chat", {
      question,
      holdings,
    }),

  chatById: (portfolioId, question) =>
    api.post(`/portfolio/${portfolioId}/ai-chat`, {
      question,
    }),
};

export default api;