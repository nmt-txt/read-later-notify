const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

// Keycloakの公開鍵を取得するためのクライアント設定
const client = jwksClient({
  jwksUri: process.env.JWT_JWKS_URL
});

// 公開鍵を動的に取得する関数
function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

// 複数Issuer対応: JWT_ISSUERS_JSON のみを使用
function getIssuers() {
  const issuersJson = process.env.JWT_ISSUERS_JSON;
  if (issuersJson && issuersJson.trim().length > 0) {
    try {
      const parsed = JSON.parse(issuersJson);
      if (Array.isArray(parsed)) {
        return parsed.filter((issuer) => typeof issuer === 'string' && issuer.trim().length > 0);
      }
    } catch (e) {
      // JSONが壊れている場合は従来の単一Issuerにフォールバック
    }
  }

  return [];
}

function verifyWithIssuers(token, issuers, callback) {
  const tryNext = (index) => {
    if (index >= issuers.length) {
      return callback(new Error('Token verification failed for all issuers'));
    }

    jwt.verify(token, getKey, {
      issuer: issuers[index],
      algorithms: ['RS256']
    }, (err, decoded) => {
      if (err) {
        return tryNext(index + 1);
      }
      return callback(null, decoded);
    });
  };

  tryNext(0);
}

// 検証ミドルウェア
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];

  const issuers = getIssuers();
  if (issuers.length === 0) {
    return res.status(500).json({ message: 'Issuer is not configured' });
  }

  // JWTの検証（複数Issuerを逐次検証）
  verifyWithIssuers(token, issuers, (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: 'Token verification failed', error: err.message });
    }

    // 検証成功：ユーザーIDやロールを抽出してreqにセット
    req.user = {
      id: decoded.sub,
      preferred_username: decoded.preferred_username,
      // Keycloakのロールは通常 realm_access.roles に入っている
      roles: decoded.realm_access ? decoded.realm_access.roles : []
    };

    next();
  });
};

module.exports = verifyToken;