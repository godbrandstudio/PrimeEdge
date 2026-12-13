import { defineConfig } from 'astro/config';
import { handleEnquiry } from './api/enquiry.mjs';
export default defineConfig({vite:{plugins:[{name:'primeedge-enquiries',configureServer(server){server.middlewares.use('/api/enquiry',(req,res,next)=>handleEnquiry(req,res).catch(next))}}]}});