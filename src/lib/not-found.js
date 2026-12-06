/**
 * İçerik (ör. ilan) bulunamadığında 404 sayfasını göster. Adres çubuğundaki URL korunur
 * (geri tuşu bozulmaz), yalnızca sayfa 404 bileşenine geçer.
 *
 * @param {import('vue-router').Router} router
 * @param {import('vue-router').RouteLocationNormalizedLoaded} route
 */
export function showNotFound(router, route) {
    return router.replace({
        name: 'not-found',
        params: { pathMatch: route.path.replace(/^\//, '').split('/') },
        query: route.query,
        hash: route.hash,
    })
}
