// Vite serves separate assets online and embeds these files for offline design review.
const images = import.meta.glob<string>('./media/*.webp', {eager:true, import:'default'})
export const photo = (name:string) => images['./media/'+name+'.webp']
