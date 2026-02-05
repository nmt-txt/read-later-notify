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

// 検証ミドルウェア
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];

  // console.log(`issuer: ${process.env.JWT_ISSUER}`);

  // JWTの検証
  jwt.verify(token, getKey, {
    issuer: process.env.JWT_ISSUER, // 発行者の検証
    algorithms: ['RS256']
  }, (err, decoded) => {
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