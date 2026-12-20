import {useEffect, useRef, useState} from 'react'
import {PictureOutlined} from '@ant-design/icons'

// 只有进入可视区域的图片才查询缓存。202 表示服务器正在下载，失败则保留占位图。
export default function ModThumbnail({src}) {
    const container = useRef(null)
    const [image, setImage] = useState(null)
    useEffect(() => {
        if (!src || src === 'xxx') return
        const controller = new AbortController()
        const {signal} = controller
        let timer, objectURL
        async function load(delay = 1000) {
            try {
                const response = await fetch(src, {signal})
                if (signal.aborted) return
                if (response.status === 202 && delay <= 16000) {
                    timer = setTimeout(() => load(delay * 2), delay)
                    return
                }
                if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('image/')) return
                const blob = await response.blob()
                if (signal.aborted) return
                objectURL = URL.createObjectURL(blob)
                setImage({src, objectURL})
            } catch {
                // 切换模组或图片不可用都不影响列表。
            }
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect()
                load()
            }
        }, {rootMargin: '128px'})
        observer.observe(container.current)
        return () => {
            controller.abort()
            observer.disconnect()
            clearTimeout(timer)
            if (objectURL) URL.revokeObjectURL(objectURL)
        }
    }, [src])

    return <span ref={container} style={{display: 'inline-grid', placeItems: 'center', width: 64, height: 64}}>
        {image && image.src === src
            ? <img alt="" width={64} height={64} decoding="async" src={image.objectURL} onError={() => setImage(null)}/>
            : <PictureOutlined style={{fontSize: 24, opacity: 0.45}}/>}
    </span>
}
