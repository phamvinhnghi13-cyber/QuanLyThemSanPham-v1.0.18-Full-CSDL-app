<?php
/**
 * WPCode Snippet - Linh Kiện Pin Tháp Mười (linhkienpinthapmuoi.io.vn)
 * Hỗ trợ:
 * 1. Mở CORS cho ứng dụng Quản Lý & Thêm Sản Phẩm (APK / Web)
 * 2. Nhận ảnh đại diện (_lkptm_image_base64) & album ảnh (_lkptm_gallery_base64) qua WooCommerce REST API
 */

add_action('init', function () {
    if (isset($_SERVER['REQUEST_URI']) && strpos($_SERVER['REQUEST_URI'], '/wp-json/') !== false) {
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce');
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            status_header(200);
            exit;
        }
    }
}, 1);

function lkptm_upload_base64_image($base64_str, $post_id, $prefix = 'lkptm') {
    if (empty($base64_str) || strpos($base64_str, 'data:image/') !== 0) return 0;
    if (!preg_match('/^data:image\/(\w+);base64,/', $base64_str, $type)) return 0;
    $ext = strtolower($type[1]);
    if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'])) $ext = 'jpg';
    $data = base64_decode(substr($base64_str, strpos($base64_str, ',') + 1));
    if (!$data) return 0;

    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/media.php';
    require_once ABSPATH . 'wp-admin/includes/image.php';

    $filename = sanitize_file_name($prefix . '-' . $post_id . '-' . time() . '-' . wp_rand(100, 999) . '.' . $ext);
    $upload = wp_upload_bits($filename, null, $data);
    if (!empty($upload['error'])) return 0;

    $filetype = wp_check_filetype($upload['file'], null);
    $attach_id = wp_insert_attachment([
        'post_mime_type' => $filetype['type'],
        'post_title'     => preg_replace('/\.[^.]+$/', '', basename($upload['file'])),
        'post_content'   => '',
        'post_status'    => 'inherit'
    ], $upload['file'], $post_id);

    if (is_wp_error($attach_id) || !$attach_id) return 0;
    $attach_data = wp_generate_attachment_metadata($attach_id, $upload['file']);
    wp_update_attachment_metadata($attach_id, $attach_data);
    return (int) $attach_id;
}

add_action('woocommerce_rest_insert_product_object', function ($product, $request, $creating) {
    $post_id = $product->get_id();
    if (!$post_id) return;

    $meta_data = $request->get_param('meta_data');
    if (!is_array($meta_data)) return;

    foreach ($meta_data as $item) {
        if (!is_array($item) || empty($item['key']) || empty($item['value'])) continue;

        if ($item['key'] === '_lkptm_image_base64') {
            $aid = lkptm_upload_base64_image($item['value'], $post_id, 'lkptm-main');
            if ($aid) {
                set_post_thumbnail($post_id, $aid);
                delete_post_meta($post_id, '_lkptm_image_base64');
            }
        }

        if ($item['key'] === '_lkptm_gallery_base64') {
            $arr = is_array($item['value']) ? $item['value'] : json_decode($item['value'], true);
            if (is_array($arr) && !empty($arr)) {
                $ids = [];
                foreach ($arr as $idx => $b64) {
                    $gid = lkptm_upload_base64_image($b64, $post_id, 'lkptm-gal-' . $idx);
                    if ($gid) $ids[] = $gid;
                }
                if (!empty($ids)) {
                    update_post_meta($post_id, '_product_image_gallery', implode(',', $ids));
                }
                delete_post_meta($post_id, '_lkptm_gallery_base64');
            }
        }
    }
}, 10, 3);
