import { useEffect, useState } from 'react'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { formatNumber } from '../../i18n/format.js'
import { Button } from '../../components/Button/Button.jsx'
import { csvDocument } from '../../lib/csvReport.js'
import styles from './AdminPage.module.css'

const columns = ['enrollments','completed_stages','quiz_attempts','passed_attempts','project_submissions']
export function RoadmapReport({ t, language }) {
  const [offset,setOffset] = useState(0)
  const [rows,setRows] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState(false)
  const [attempt,setAttempt] = useState(0)
  const [exporting,setExporting] = useState(false)
  const [exportError,setExportError] = useState(false)
  useEffect(() => {
    let active=true
    setLoading(true);setError(false)
    getSupabaseClient().rpc('careerx_admin_roadmap_report',{p_limit:50,p_offset:offset}).then(({data,error:failure}) => {
      if(!active)return
      if(failure){setError(true);return}
      setRows(data)
    }).catch(()=>{if(active)setError(true)}).finally(()=>{if(active)setLoading(false)})
    return ()=>{active=false}
  },[offset,attempt])
  async function exportReport() {
    if(exporting)return
    setExporting(true);setExportError(false)
    try {
      const client=getSupabaseClient(), all=[]
      for(let page=0;;page++) {
        const {data,error:failure}=await client.rpc('careerx_admin_roadmap_report',{p_limit:100,p_offset:page*100})
        if(failure || !Array.isArray(data))throw new Error('Report unavailable')
        all.push(...data)
        if(all.length>5000)throw new Error('Report exceeds export limit')
        if(data.length<100)break
      }
      const rows=[[t('roadmapReportName'),...columns.map(key=>t(`learningMetrics.${key}`))],...all.map(row=>[row.title || row.roadmap_id,...columns.map(key=>row[key])])]
      const url=URL.createObjectURL(new Blob([csvDocument(rows)],{type:'text/csv;charset=utf-8'}))
      const link=document.createElement('a');link.href=url;link.download='careerx-roadmap-report.csv';document.body.append(link);link.click();link.remove()
      setTimeout(()=>URL.revokeObjectURL(url),1000)
    } catch {setExportError(true)} finally {setExporting(false)}
  }
  return <section>
    <h2>{t('roadmapReport')}</h2>
    <p>{t('roadmapReportDescription')}</p>
    <Button variant="secondary" disabled={exporting || loading || error} onClick={exportReport}>{t(exporting?'reportExporting':'reportExport')}</Button>
    {exportError?<p role="alert">{t('reportExportError')}</p>:null}
    {loading?<p role="status">{t('loading')}</p>:error?<><p role="alert">{t('loadError')}</p><Button onClick={()=>setAttempt(value=>value+1)}>{t('retry')}</Button></>:<>
      <div className={styles.tableScroll}><table className={styles.reportTable}>
        <thead><tr><th scope="col">{t('roadmapReportName')}</th>{columns.map(key=><th scope="col" key={key}>{t(`learningMetrics.${key}`)}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.roadmap_id}><th scope="row"><span lang="en" dir="auto">{row.title || row.roadmap_id}</span></th>{columns.map(key=><td key={key}>{formatNumber(language,row[key])}</td>)}</tr>)}</tbody>
      </table></div>
      {!rows.length?<p>{t('roadmapReportEmpty')}</p>:null}
      <div className={styles.pagination}><Button variant="secondary" disabled={offset===0} onClick={()=>setOffset(value=>Math.max(0,value-50))}>{t('previous')}</Button><Button variant="secondary" disabled={rows.length<50} onClick={()=>setOffset(value=>value+50)}>{t('next')}</Button></div>
    </>}
  </section>
}
